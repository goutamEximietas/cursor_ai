'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.changeColumn('Interviews', 'interviewLink', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.changeColumn('Interviews', 'interviewLink', {
      type: Sequelize.STRING,
      allowNull: false,
    });
  },
};
