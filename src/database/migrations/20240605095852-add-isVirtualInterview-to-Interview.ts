'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    await queryInterface.addColumn('Interviews', 'isVirtualInterview', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
  },

  async down(queryInterface: any, Sequelize: any) {
    await queryInterface.removeColumn('Interviews', 'isVirtualInterview');
  },
};
