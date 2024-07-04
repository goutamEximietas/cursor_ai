'use strict';

module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.changeColumn('Requisitions', 'minExperience', {
      type: Sequelize.FLOAT,
      allowNull: false,
    });

    await queryInterface.changeColumn('Requisitions', 'maxExperience', {
      type: Sequelize.FLOAT,
      allowNull: false,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    await queryInterface.changeColumn('Requisitions', 'minExperience', {
      type: Sequelize.INTEGER,
      allowNull: false,
    });

    await queryInterface.changeColumn('Requisitions', 'maxExperience', {
      type: Sequelize.INTEGER,
      allowNull: false,
    });
  },
};
